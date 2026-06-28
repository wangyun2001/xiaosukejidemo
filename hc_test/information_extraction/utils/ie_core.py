"""Core utilities for tender information extraction.

The public entry point is :func:`extract_bid_fields`. It reads a tender
document, sends the content to an OpenAI-compatible chat model, and returns
the model's structured JSON result as a Python dict.
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import Any


DEFAULT_MODEL = "gpt-4o"
DEFAULT_BASE_URL = "https://api.openai-next.com/v1"
DEFAULT_MAX_DOCUMENT_CHARS = 120_000
DEFAULT_REQUEST_TIMEOUT = 120.0


EXTRACTION_SCHEMA: dict[str, Any] = {
    "元信息": {
        "源文件": "string",
        "模型": "string",
        "文档是否截断": "boolean",
    },
    "基础信息": {
        "项目名称": "string|null",
        "项目编号": "string|null",
        "招标人或甲方": "string|null",
        "文件类型": "招标文件|技术任务书|SOR|SOW|合作意向书|其他|未知",
    },
    "目标客户筛选": {
        "核心客户名称": "string|null",
        "行业标签": ["string"],
    },
    "业务范围筛选": {
        "命中业务关键词": ["智能诊修|智能诊断|汽车诊断|远程诊断|智能维修|引导诊断|其他"],
        "业务范围摘要": "string|null",
    },
    "公司资质筛选": {
        "成立年限要求": "string|null",
        "公司人员规模要求": "string|null",
        "注册资金要求": "string|null",
        "数据安全或信息安全证书要求": ["string"],
        "软件或质量管理证书要求": ["string"],
        "其他资质要求": ["string"],
        "业绩要求": ["string"],
    },
    "招投标数据源": {
        "数据源类型": "网站|公众号|小程序|本地文件|未知",
        "数据源链接": "string|null",
    },
    "线索触达": {
        "线索对接人": ["string"],
        "邮箱": ["string"],
        "手机或电话": ["string"],
    },
}


EXTRACTION_REQUIREMENTS = """
抽取字段说明：
1. 目标客户筛选
   - 核心客户名称：识别标书中的客户、甲方、招标人或项目所属主机厂，例如东风、北汽、广汽等。
   - 行业标签：识别是否属于汽车、主机厂、智能网联汽车、售后维修、诊断诊修等行业标签。
2. 业务范围筛选
   - 关注智能诊修、智能诊断、汽车诊断、远程诊断、智能维修、引导诊断等业务关键词。
   - 总结项目业务范围、建设内容、核心系统或平台能力。
3. 公司资质筛选
   - 抽取成立年限、公司人员规模、注册资金要求。
   - 抽取数据安全、信息安全、CMMI、ISO9001、ISO20000、ISO27001、软件企业证书、等保等资质要求。
   - 抽取汽车行业、主机厂、诊断/诊修类项目等相关业绩要求。
4. 招投标数据源
   - 抽取数据源类型：网站、公众号、小程序、本地文件或未知。
   - 抽取文档中出现的招投标链接、公告链接、采购平台链接等。
5. 线索触达
   - 抽取线索对接人、联系人、邮箱、手机、电话等联系方式。
""".strip()


def read_document_text(file_path: str | Path) -> str:
    """Read text from a supported local document.

    Supported formats:
    - ``.docx`` through ``python-docx``
    - ``.doc`` by converting to a temporary ``.docx`` first, then ``python-docx``
    - ``.rtf`` through ``striprtf``
    - ``.pdf`` through ``pypdf``
    - plain text files
    """

    path = Path(file_path).expanduser().resolve()
    if not path.exists():
        raise FileNotFoundError(f"文件不存在: {path}")

    suffix = path.suffix.lower()
    if suffix == ".docx":
        return extract_docx_text(path)
    if suffix == ".doc":
        return _read_doc_text(path)
    if suffix == ".rtf":
        return _read_rtf_text(path)
    if suffix == ".pdf":
        return _read_pdf_text(path)
    if suffix in {".txt", ".md", ".csv"}:
        return path.read_text(encoding="utf-8", errors="ignore")

    raise ValueError(f"暂不支持读取该文件类型: {path.suffix}")


def extract_docx_text(file_path: str | Path) -> str:
    """Extract paragraphs and tables from a ``.docx`` file with python-docx."""

    path = Path(file_path)
    from docx import Document

    parts: list[str] = []
    document = Document(str(path))

    parts.extend(_docx_paragraphs_text(document.paragraphs))
    parts.extend(_docx_tables_text(document.tables))

    for section in document.sections:
        parts.extend(_docx_paragraphs_text(section.header.paragraphs))
        parts.extend(_docx_tables_text(section.header.tables))
        parts.extend(_docx_paragraphs_text(section.footer.paragraphs))
        parts.extend(_docx_tables_text(section.footer.tables))

    return _clean_text("\n\n".join(parts))


def build_extraction_messages(
    tender_text: str,
    *,
    tender_path: str | Path,
    max_document_chars: int = DEFAULT_MAX_DOCUMENT_CHARS,
) -> tuple[list[dict[str, str]], dict[str, Any]]:
    """Build chat messages and prompt metadata for the extraction call."""

    limited_text, was_truncated = _limit_text(tender_text, max_document_chars)
    source_name = str(tender_path)

    system_prompt = (
        "你是专业的汽车行业招投标线索分析助手。"
        "你的任务是从招标文件、SOR、SOW、技术任务书等文本中抽取结构化字段。"
        "必须基于原文，不能臆造；没有出现的信息用 null、空数组或“未知”。"
        "输出必须是合法 JSON，不要输出 Markdown。"
    )
    user_prompt = f"""
请根据《抽取字段说明》，从《标书文本》中抽取信息。

要求：
1. 严格按照给定 JSON schema 的中文字段名输出。
2. 字段结果直接写在字段名后，不要包裹为子对象。
3. 只抽取 JSON schema 中定义的字段，不要输出 schema 外字段。
4. 只输出 JSON 对象，不要额外解释。

JSON schema：
{json.dumps(EXTRACTION_SCHEMA, ensure_ascii=False, indent=2)}

《抽取字段说明》
{EXTRACTION_REQUIREMENTS}

《标书文本》
文件：{source_name}
{limited_text}
""".strip()

    prompt_meta = {
        "source_file": source_name,
        "document_chars": len(tender_text),
        "sent_document_chars": len(limited_text),
        "was_truncated": was_truncated,
    }
    return (
        [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        prompt_meta,
    )


def extract_bid_fields(
    tender_path: str | Path,
    *,
    api_key: str | None = None,
    base_url: str = DEFAULT_BASE_URL,
    model: str = DEFAULT_MODEL,
    max_document_chars: int = DEFAULT_MAX_DOCUMENT_CHARS,
    prompt_dump_path: str | Path | None = None,
    request_timeout: float = DEFAULT_REQUEST_TIMEOUT,
    temperature: float = 0,
) -> dict[str, Any]:
    """Extract structured fields from a tender file with a chat model.

    Parameters
    ----------
    tender_path:
        Local tender document path.
    api_key, base_url, model:
        OpenAI-compatible API settings. If ``api_key`` is not provided, the
        function reads ``OPENAI_API_KEY`` from the environment.
    max_document_chars:
        Maximum tender text characters sent in one model call.
    prompt_dump_path:
        Optional local path for replacing the full prompt dump before calling
        the model.
    temperature:
        Model temperature. Extraction defaults to deterministic output.
    """

    tender_file = Path(tender_path).expanduser().resolve()

    tender_text = read_document_text(tender_file)
    messages, prompt_meta = build_extraction_messages(
        tender_text,
        tender_path=tender_file,
        max_document_chars=max_document_chars,
    )
    if prompt_dump_path is not None:
        write_prompt_dump(messages, prompt_meta, prompt_dump_path)

    raw_content = _call_chat_model(
        messages,
        api_key=api_key,
        base_url=base_url,
        model=model,
        request_timeout=request_timeout,
        temperature=temperature,
    )
    result = _loads_json_object(raw_content)
    return _normalize_result(result, tender_file=tender_file, model=model, prompt_meta=prompt_meta)


def to_pretty_json(data: Any) -> str:
    """Return readable Chinese JSON."""

    return json.dumps(data, ensure_ascii=False, indent=2)


def write_prompt_dump(
    messages: list[dict[str, str]],
    prompt_meta: dict[str, Any],
    output_path: str | Path,
) -> None:
    """Replace a local file with the exact chat messages sent to the model."""

    path = Path(output_path).expanduser().resolve()
    path.parent.mkdir(parents=True, exist_ok=True)

    parts = ["PROMPT_META=" + json.dumps(prompt_meta, ensure_ascii=False, indent=2)]
    for index, message in enumerate(messages):
        content = message["content"]
        parts.append(f"===== MESSAGE {index} role={message['role']} chars={len(content)} =====")
        parts.append(content)

    path.write_text("\n\n".join(parts) + "\n", encoding="utf-8")


def _call_chat_model(
    messages: list[dict[str, str]],
    *,
    api_key: str | None,
    base_url: str,
    model: str,
    request_timeout: float,
    temperature: float,
) -> str:
    from openai import OpenAI

    resolved_key = api_key or os.getenv("OPENAI_API_KEY")
    if not resolved_key:
        raise ValueError("缺少 API key，请传入 api_key 或设置 OPENAI_API_KEY。")
    client = OpenAI(api_key=resolved_key, base_url=base_url, timeout=request_timeout, max_retries=0)

    kwargs: dict[str, Any] = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "response_format": {"type": "json_object"},
    }
    try:
        response = client.chat.completions.create(**kwargs)
    except TypeError:
        kwargs.pop("response_format", None)
        response = client.chat.completions.create(**kwargs)

    content = response.choices[0].message.content
    if not content:
        raise ValueError("模型返回为空。")
    return content


def _normalize_result(
    result: dict[str, Any],
    *,
    tender_file: Path,
    model: str,
    prompt_meta: dict[str, Any],
) -> dict[str, Any]:
    """Fill metadata that should come from code rather than the model."""

    result["元信息"] = {
        "源文件": str(tender_file),
        "模型": model,
        "文档是否截断": prompt_meta["was_truncated"],
        "原文字符数": prompt_meta["document_chars"],
        "发送字符数": prompt_meta["sent_document_chars"],
    }
    return result


def _loads_json_object(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)

    try:
        data = json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start == -1 or end == -1 or end <= start:
            raise
        data = json.loads(cleaned[start : end + 1])

    if not isinstance(data, dict):
        raise ValueError("模型输出不是 JSON 对象。")
    return data


def _docx_paragraphs_text(paragraphs: Any) -> list[str]:
    return [_clean_inline_text(paragraph.text) for paragraph in paragraphs if _clean_inline_text(paragraph.text)]


def _docx_tables_text(tables: Any) -> list[str]:
    rows: list[str] = []
    for table in tables:
        for row in table.rows:
            cells = [_clean_inline_text(cell.text.replace("\n", " / ")) for cell in row.cells]
            if any(cells):
                rows.append("| " + " | ".join(cells) + " |")
    return rows


def _clean_text(text: str) -> str:
    text = text.replace("\u3000", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n[ \t]+", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def _clean_inline_text(text: str) -> str:
    text = text.replace("\u3000", " ")
    text = re.sub(r"[ \t]+", " ", text)
    return text.strip()


def _limit_text(text: str, max_chars: int) -> tuple[str, bool]:
    if max_chars <= 0 or len(text) <= max_chars:
        return text, False

    head_chars = int(max_chars * 0.68)
    tail_chars = max_chars - head_chars
    limited = (
        text[:head_chars].rstrip()
        + "\n\n[...中间内容因超过 max_document_chars 已省略...]\n\n"
        + text[-tail_chars:].lstrip()
    )
    return limited, True


def _read_doc_text(path: Path) -> str:
    with tempfile.TemporaryDirectory(prefix="bid_ie_doc_") as temp_dir:
        converted_path = Path(temp_dir) / f"{path.stem}.docx"
        _convert_doc_to_docx(path, converted_path)
        return extract_docx_text(converted_path)


def _convert_doc_to_docx(path: Path, output_path: Path, *, timeout: int = 120) -> None:
    textutil = shutil.which("textutil") or "/usr/bin/textutil"
    if not Path(textutil).exists():
        raise RuntimeError("当前环境找不到可用的 .doc 到 .docx 转换器。")

    completed = subprocess.run(
        [textutil, "-convert", "docx", "-output", str(output_path), str(path)],
        check=False,
        capture_output=True,
        timeout=timeout,
    )
    if completed.returncode != 0 or not output_path.exists():
        message = completed.stderr.decode("utf-8", errors="ignore").strip()
        raise RuntimeError(f".doc 转 .docx 失败: {message}")


def _read_rtf_text(path: Path) -> str:
    from striprtf.striprtf import rtf_to_text

    text = rtf_to_text(path.read_text(encoding="utf-8", errors="ignore"))
    return _clean_text(text)


def _read_pdf_text(path: Path) -> str:
    from pypdf import PdfReader

    reader = PdfReader(str(path))
    text = _clean_text("\n\n".join(page.extract_text() or "" for page in reader.pages))
    if len(text) < 20:
        raise RuntimeError("PDF 中未提取到文字内容；当前只支持文字型 PDF，不支持图片或扫描件 PDF。")
    return text

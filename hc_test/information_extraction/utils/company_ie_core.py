"""Core utilities for company profile information extraction.

The public entry point is :func:`extract_company_fields`. It reads a local
company introduction document, sends the extracted text to an OpenAI-compatible
chat model, and returns the structured company fields shown in the demo form.
"""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

try:
    from .ie_core import (
        DEFAULT_BASE_URL,
        DEFAULT_MAX_DOCUMENT_CHARS,
        DEFAULT_MODEL,
        DEFAULT_REQUEST_TIMEOUT,
        _call_chat_model,
        _limit_text,
        _loads_json_object,
        read_document_text,
        to_pretty_json,
        write_prompt_dump,
    )
except ImportError:
    from ie_core import (  # type: ignore
        DEFAULT_BASE_URL,
        DEFAULT_MAX_DOCUMENT_CHARS,
        DEFAULT_MODEL,
        DEFAULT_REQUEST_TIMEOUT,
        _call_chat_model,
        _limit_text,
        _loads_json_object,
        read_document_text,
        to_pretty_json,
        write_prompt_dump,
    )


COMPANY_EXTRACTION_SCHEMA: dict[str, Any] = {
    "元信息": {
        "源文件": "string",
        "模型": "string",
        "文档是否截断": "boolean",
    },
    "A. 基础信息": {
        "公司名称": "string|null",
        "成立年份": "string|null",
        "公司人员规模": "string|null",
        "注册资金": "string|null",
        "所在城市": "string|null",
        "公司官网": "string|null",
        "联系人姓名": "string|null",
        "联系人手机号或邮箱": "string|null",
    },
    "B. 产品与业务能力": {
        "核心产品或服务": "string|null",
        "服务行业": "string|null",
        "典型客户类型": "string|null",
        "是否具备智能诊修相关能力": "具备|不具备|不确定",
    },
    "C. 公司资质筛选": {
        "CMMI": "已具备|申请中|暂不具备|不确定",
        "ISO9001": "已具备|申请中|暂不具备|不确定",
        "ISO20000": "已具备|申请中|暂不具备|不确定",
        "ISO27001": "已具备|申请中|暂不具备|不确定",
        "等保": "已具备|申请中|暂不具备|不确定",
        "高新技术企业": "已具备|申请中|暂不具备|不确定",
    },
}


COMPANY_EXTRACTION_REQUIREMENTS = """
抽取字段说明：
1. 基础信息
   - 公司名称：抽取公司完整中文名称；如果只出现英文名，也可以抽取英文名。
   - 成立年份：只输出年份，例如 2018；原文没有明确年份时输出 null。
   - 公司人员规模：保留原文中的人数、区间或规模描述，例如 101-300 人。
   - 注册资金：保留原文金额和单位，例如 1000 万元。
   - 所在城市：抽取公司所在地城市，例如 上海、北京。
   - 公司官网：抽取官网 URL；如果没有官网，输出 null。
   - 联系人姓名：抽取商务联系人、销售联系人、项目联系人等姓名。
   - 联系人手机号或邮箱：抽取手机号、电话或邮箱；多个联系方式用中文分号连接。
2. 产品与业务能力
   - 核心产品或服务：概括公司主要产品、服务、解决方案或平台。
   - 服务行业：概括服务行业，例如汽车、主机厂、售后服务、文旅、数字娱乐等。
   - 典型客户类型：抽取或概括客户类型，例如主机厂、4S店集团、车联网平台、政府、景区等。
   - 是否具备智能诊修相关能力：如果原文明确出现智能诊断、远程诊断、智能维修、维修工单、维修知识库、汽车售后诊修平台等能力，输出“具备”；如果明确无相关能力，输出“不具备”；信息不足输出“不确定”。
3. 公司资质筛选
   - CMMI、ISO9001、ISO20000、ISO27001、等保、高新技术企业均输出状态。
   - 原文明确已获得、已认证、通过认证、具有证书时输出“已具备”。
   - 原文明确正在申请、申请中、筹备认证时输出“申请中”。
   - 原文明确没有、不具备时输出“暂不具备”。
   - 原文没有提到时输出“不确定”。
""".strip()


COMPANY_FIELD_DEFAULTS: dict[str, dict[str, Any]] = {
    "A. 基础信息": {
        "公司名称": None,
        "成立年份": None,
        "公司人员规模": None,
        "注册资金": None,
        "所在城市": None,
        "公司官网": None,
        "联系人姓名": None,
        "联系人手机号或邮箱": None,
    },
    "B. 产品与业务能力": {
        "核心产品或服务": None,
        "服务行业": None,
        "典型客户类型": None,
        "是否具备智能诊修相关能力": "不确定",
    },
    "C. 公司资质筛选": {
        "CMMI": "不确定",
        "ISO9001": "不确定",
        "ISO20000": "不确定",
        "ISO27001": "不确定",
        "等保": "不确定",
        "高新技术企业": "不确定",
    },
}


def build_company_extraction_messages(
    company_text: str,
    *,
    company_path: str | Path,
    max_document_chars: int = DEFAULT_MAX_DOCUMENT_CHARS,
) -> tuple[list[dict[str, str]], dict[str, Any]]:
    """Build chat messages and prompt metadata for company extraction."""

    limited_text, was_truncated = _limit_text(company_text, max_document_chars)
    source_name = str(company_path)

    system_prompt = (
        "你是专业的公司信息抽取助手。"
        "你的任务是从公司介绍、宣传册、官网资料、PDF 或 Word 文本中抽取结构化字段。"
        "必须基于原文，不能臆造；没有出现的信息按字段要求输出 null 或“不确定”。"
        "输出必须是合法 JSON，不要输出 Markdown。"
    )
    user_prompt = f"""
请根据《抽取字段说明》，从《公司资料文本》中抽取公司信息。

要求：
1. 严格按照给定 JSON schema 的中文字段名输出。
2. 字段结果直接写在字段名后，不要包裹为子对象。
3. 不要输出证据、置信度、来源页码或解释。
4. 只抽取 JSON schema 中定义的字段，不要输出 schema 外字段。
5. 只输出 JSON 对象，不要额外解释。

JSON schema：
{json.dumps(COMPANY_EXTRACTION_SCHEMA, ensure_ascii=False, indent=2)}

《抽取字段说明》
{COMPANY_EXTRACTION_REQUIREMENTS}

《公司资料文本》
文件：{source_name}
{limited_text}
""".strip()

    prompt_meta = {
        "source_file": source_name,
        "document_chars": len(company_text),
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


def extract_company_fields(
    company_path: str | Path,
    *,
    api_key: str | None = None,
    base_url: str = DEFAULT_BASE_URL,
    model: str = DEFAULT_MODEL,
    max_document_chars: int = DEFAULT_MAX_DOCUMENT_CHARS,
    prompt_dump_path: str | Path | None = None,
    request_timeout: float = DEFAULT_REQUEST_TIMEOUT,
    temperature: float = 0,
) -> dict[str, Any]:
    """Extract structured company fields from a local document with a chat model."""

    logging.getLogger("pypdf").setLevel(logging.ERROR)

    company_file = Path(company_path).expanduser().resolve()
    company_text = read_document_text(company_file)
    messages, prompt_meta = build_company_extraction_messages(
        company_text,
        company_path=company_file,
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
    return _normalize_company_result(
        result,
        company_file=company_file,
        model=model,
        prompt_meta=prompt_meta,
    )


def _normalize_company_result(
    result: dict[str, Any],
    *,
    company_file: Path,
    model: str,
    prompt_meta: dict[str, Any],
) -> dict[str, Any]:
    """Fill metadata from code and keep company fields aligned with the form."""

    shaped = _shape_company_result(result)
    return {
        "元信息": {
            "源文件": str(company_file),
            "模型": model,
            "文档是否截断": prompt_meta["was_truncated"],
            "原文字符数": prompt_meta["document_chars"],
            "发送字符数": prompt_meta["sent_document_chars"],
        },
        **shaped,
    }


def _shape_company_result(result: dict[str, Any]) -> dict[str, Any]:
    """Keep the returned object aligned with the form fields."""

    shaped: dict[str, Any] = {}
    for section_name, defaults in COMPANY_FIELD_DEFAULTS.items():
        raw_section = result.get(section_name)
        if not isinstance(raw_section, dict):
            raw_section = {}

        shaped[section_name] = {}
        for field_name, default_value in defaults.items():
            value = raw_section.get(field_name, default_value)
            if value == "":
                value = default_value
            shaped[section_name][field_name] = value

    return shaped

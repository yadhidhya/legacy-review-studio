"""Check a fixed-discount threshold when a Java comment states its contract."""
import re

from schemas.analysis_schema import StaticFinding
from services.source_features import BRACE_TOKENS

AMOUNT = r"(?:[1-9][0-9]{0,2}(?:,[0-9]{3}){1,3}|[0-9]{1,10})"
INTEGER = r"(?:0|[1-9][0-9_]{0,12})"
CONTRACT = re.compile(
    rf"//[ \t]*(?:bills?|orders?|purchases?|totals?) of "
    rf"(?P<currency>[₹$€£]?)\s*(?P<threshold>{AMOUNT}) or more (?:get|receive) "
    rf"(?P=currency)\s*(?P<discount>{AMOUNT}) off\.?[ \t]*",
    re.IGNORECASE,
)
METHOD = re.compile(
    rf"\s*(?:(?:public|protected|private|static|final)\s+)*int\s+[A-Za-z_$][\w$]*"
    rf"\s*\(\s*int\s+(?P<parameter>[A-Za-z_$][\w$]*)\s*\)\s*\{{"
    rf"\s*if\s*\(\s*(?P=parameter)\s*(?P<operator>>)\s*(?P<threshold>{INTEGER})\s*\)"
    rf"\s*\{{\s*return\s+(?P=parameter)\s*-\s*(?P<discount>{INTEGER})\s*;\s*\}}"
    rf"\s*return\s+(?P=parameter)\s*;\s*\}}",
)


def check_java_discount_boundary(source: str) -> list[StaticFinding]:
    source = source.replace("\r\n", "\n").replace("\r", "\n")
    findings = []
    for token in BRACE_TOKENS.finditer(source):
        comment = token.group("comment")
        requirement = CONTRACT.fullmatch(comment) if comment else None
        if requirement is None:
            continue
        method = METHOD.match(source, token.end())
        if method is None:
            continue
        threshold = int(requirement["threshold"].replace(",", ""))
        discount = int(requirement["discount"].replace(",", ""))
        if not 0 < discount <= threshold <= 2_147_483_647:
            continue
        if (int(method["threshold"].replace("_", "")), int(method["discount"].replace("_", ""))) != (threshold, discount):
            continue
        expected = threshold - discount
        findings.append(StaticFinding(
            rule="inclusive-discount-threshold",
            severity="warning",
            line=source.count("\n", 0, method.start("operator")) + 1,
            message=f"At {threshold:,}, the code returns {threshold:,}. The stated discount requires {expected:,}. Use >= for the inclusive threshold.",
        ))
    return findings

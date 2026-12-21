"""Language-aware source diagnostics, separate from the frozen v1 model inputs."""

import ast
import io
import re
import tokenize


SOURCE_FEATURES = (
    "linesOfCode", "blankLines", "commentLines", "branches", "loops", "methods",
    "nestingDepth", "exceptionHandlers", "numericLiterals", "imports", "typeDeclarations",
    "averageLineLength", "maximumLineLength",
)

# Brace-language counters are lexical approximations. Skip constructs that need
# a parser, such as C/C++ function declarations and JavaScript arrow functions.
IMPORTS = {
    "java": r"\bimport\b", "javascript": r"\bimport\b", "typescript": r"\bimport\b",
    "c": r"(?m)^\s*#\s*include\b", "cpp": r"(?m)^\s*#\s*include\b",
    "csharp": r"(?m)^\s*(?:global\s+)?using\s+(?!var\b)[\w.]", "go": r"(?m)^\s*import\b",
    "rust": r"(?m)^\s*(?:pub\s+)?use\b",
}
TYPES = {
    "java": r"class|interface|enum|record", "javascript": r"class",
    "typescript": r"class|interface|enum|type", "c": r"struct|union|enum",
    "cpp": r"class|struct|union|enum", "csharp": r"class|struct|interface|enum|record",
    "go": r"type", "rust": r"struct|enum|trait|union|type",
}
BRACE_TOKENS = re.compile(
    r'(?P<comment>//[^\n]*|/\*[\s\S]*?(?:\*/|\Z))'
    r'|"""[\s\S]*?(?:"""|\Z)|@"(?:""|[^"])*"'
    r'|"(?:\\.|[^"\\\n])*"|\x27(?:\\.|[^\x27\\\n])*\x27|`(?:\\.|[^`\\])*`'
)
NUMBER = re.compile(r"(?<![\w$])(?:0[xX][\da-fA-F_]+|0[bB][01_]+|"
                    r"(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]+)(?:[eE][+-]?[\d_]+)?)")


def _python_features(source: str) -> dict[str, int]:
    features: dict[str, int] = {}
    try:
        tokens = list(tokenize.generate_tokens(io.StringIO(source).readline))
    except (tokenize.TokenError, SyntaxError):
        tokens = []
    if tokens and not any(token.type == tokenize.ERRORTOKEN for token in tokens):
        ignored = {tokenize.COMMENT, tokenize.ENDMARKER, tokenize.INDENT, tokenize.DEDENT,
                   tokenize.NEWLINE, tokenize.NL}
        code_lines = {line for token in tokens if token.type not in ignored
                      for line in range(token.start[0], token.end[0] + 1)}
        features.update(linesOfCode=len(code_lines),
                        commentLines=sum(t.type == tokenize.COMMENT for t in tokens),
                        numericLiterals=sum(t.type == tokenize.NUMBER for t in tokens))
    try:
        tree = ast.parse(source)
    except (SyntaxError, ValueError, RecursionError):
        return features
    nodes = list(ast.walk(tree))
    blocks = (ast.If, ast.For, ast.AsyncFor, ast.While, ast.Try, ast.TryStar, ast.With,
              ast.AsyncWith, ast.Match, ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)
    depth = 0
    stack = [(tree, 0)]
    while stack:
        node, level = stack.pop()
        level += isinstance(node, blocks)
        depth = max(depth, level)
        stack.extend((child, level) for child in ast.iter_child_nodes(node))
    features.update(
        branches=sum(isinstance(n, (ast.If, ast.IfExp, ast.match_case)) for n in nodes),
        loops=sum(isinstance(n, (ast.For, ast.AsyncFor, ast.While, ast.comprehension)) for n in nodes),
        methods=sum(isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)) for n in nodes),
        nestingDepth=depth,
        exceptionHandlers=sum(isinstance(n, ast.ExceptHandler) for n in nodes),
        imports=sum(isinstance(n, (ast.Import, ast.ImportFrom)) for n in nodes),
        typeDeclarations=sum(isinstance(n, ast.ClassDef) for n in nodes),
    )
    return features


def _brace_features(source: str, language: str) -> dict[str, int]:
    def mask(match: re.Match[str]) -> str:
        marker = "\0" if match.lastgroup == "comment" else "_"
        return "\n".join(marker for _ in match[0].split("\n"))

    masked = BRACE_TOKENS.sub(mask, source)
    code = masked.replace("\0", " ")
    depth = deepest = 0
    for brace in re.findall(r"[{}]", code):
        depth = depth + 1 if brace == "{" else max(0, depth - 1)
        deepest = max(deepest, depth)
    features = dict(
        linesOfCode=sum(bool(line.strip()) for line in code.splitlines()),
        commentLines=sum("\0" in line for line in masked.splitlines()),
        branches=len(re.findall(r"\b(?:if|case|switch|match)\b(?!\s*[.:])", code)),
        loops=len(re.findall(r"\b(?:for|while|loop|foreach)\b(?!\s*[.:])", code)),
        nestingDepth=deepest,
        numericLiterals=len(NUMBER.findall(code)),
        imports=len(re.findall(IMPORTS[language], code)),
        typeDeclarations=len(re.findall(rf"\b(?:{TYPES[language]})\s+\w+", code)),
    )
    if language in {"java", "javascript", "typescript", "cpp", "csharp"}:
        features["exceptionHandlers"] = len(re.findall(r"\bcatch\s*(?:\(|\{)", code))
    if language in {"go", "rust"}:
        pattern = r"\bfunc\s+(?:\([^()]*\)\s*)?\w+\s*\(" if language == "go" else r"\bfn\s+\w+"
        features["methods"] = len(re.findall(pattern, code))
    return features


def extract_source_features(source: str, language: str, java_model_features=None) -> dict[str, int | float]:
    lines = source.splitlines()
    features = {
        "blankLines": sum(not line.strip() for line in lines),
        "averageLineLength": round(sum(map(len, lines)) / len(lines), 2) if lines else 0.0,
        "maximumLineLength": max(map(len, lines), default=0),
    }
    if language == "python":
        features.update(_python_features(source))
    elif language in IMPORTS:
        features.update(_brace_features(source, language))
    if java_model_features is not None:
        features.update({key: value for key, value in java_model_features.items() if key in SOURCE_FEATURES})
    return features

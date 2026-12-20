"""노트 검사기. 사용: python3 tools/check_notes.py <과목>/<장 폴더> (repo 루트에서 실행)

장 README의 소주제 표에서 정리 완료 상태인 노트를 찾아 형식, 글자 수, 출처, 휴대폰 너비 기준을 검사합니다.
규칙은 repo 루트 CLAUDE.md의 "학습 노트 작성 규칙"에 있습니다.
"""
import re
import unicodedata
import sys
from pathlib import Path

LIMIT = 2000
BANNED = [r"—"]
# 390px 화면의 코드 블록 한 줄에 영문 39자, 한글 27자가 들어갑니다(13.5px 고정폭 글꼴로 잰 값).
# 한글처럼 넓은 글자는 영문 1.5자로 셉니다.
CODE_WIDTH = 39


def line_width(line: str) -> float:
    return sum(1.5 if unicodedata.east_asian_width(c) in "WF" else 1 for c in line)
STATUSES = {"예정", "정리 완료", "복습 필요"}


def body_length(text: str) -> int:
    """본문 글자 수. 제목, 코드 블록, 표, 출처 절, HTML 주석은 빼고 링크는 글자만 센다."""
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"```.*?```", "", text, flags=re.S)
    text = re.split(r"^## 출처\s*$", text, flags=re.M)[0]
    lines = []
    for line in text.splitlines():
        if line.startswith("# ") or line.lstrip().startswith("|"):
            continue
        line = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", line)
        line = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", line)
        line = re.sub(r"^\s*(?:[-*]|\d+\.|>|#{2,6})\s+", "", line)
        line = line.replace("**", "").replace("`", "")
        if line.strip():
            lines.append(line.strip())
    return len("\n".join(lines))


def check_note(path: Path, chapter_dir: Path, errors: list, warnings: list) -> int:
    text = path.read_text(encoding="utf-8")
    name = path.name
    first = text.splitlines()[0] if text else ""
    if not first.startswith("# "):
        errors.append(f"{name}: 첫 줄이 '# 제목'이 아닙니다")
    if not re.search(r"^> \S", text, re.M):
        errors.append(f"{name}: 한 줄 정의(> 인용문)가 없습니다")
    if not re.search(r"^## 핵심\s*$", text, re.M):
        errors.append(f"{name}: '## 핵심' 절이 없습니다")
    src = re.split(r"^## 출처\s*$", text, flags=re.M)
    if len(src) < 2:
        errors.append(f"{name}: '## 출처' 절이 없습니다")
    else:
        links = re.findall(r"\]\((https?://[^)\s]+)\)", src[1])
        if len(links) < 2:
            errors.append(f"{name}: 출처 링크가 {len(links)}개입니다 (2개 이상)")
    if "<!--" in text:
        errors.append(f"{name}: 템플릿 주석(<!-- -->)이 남아 있습니다")
    if re.search(r"```mermaid", text):
        errors.append(f"{name}: mermaid는 쓰지 않습니다 (모바일에서 무거움). 그림은 SVG 파일로 만듭니다")
    if re.search(r"^\s*[-*]\s+\*\*[^*]+\*\*", text, re.M):
        errors.append(f"{name}: 목록 항목 앞에 굵은 머리말을 달지 않습니다")
    plain = re.sub(r"`[^`\n]*`", "", re.sub(r"```.*?```", "", text, flags=re.S))
    tags = re.findall(r"</?([a-zA-Z][a-zA-Z0-9]*)[\s/>]", plain)
    if tags:
        errors.append(f"{name}: HTML 태그를 쓰지 않습니다 ({', '.join(sorted(set(tags)))})")
    for pat in BANNED:
        if re.search(pat, text):
            errors.append(f"{name}: 금지 표현 {pat}")
    for m in re.finditer(r"!\[[^\]]*\]\(([^)]+)\)", text):
        target = m.group(1)
        if target.startswith("http"):
            errors.append(f"{name}: 그림은 repo 안의 SVG 파일로 둡니다 ({target})")
        elif not (chapter_dir / target).exists():
            errors.append(f"{name}: 그림 파일이 없습니다 ({target})")
    for m in re.finditer(r"(?<!!)\[[^\]]*\]\(([^)#]+)(#[^)]*)?\)", text):
        target = m.group(1)
        if target.startswith("http"):
            continue
        if not (chapter_dir / target).resolve().exists():
            warnings.append(f"{name}: 링크 대상이 아직 없습니다 ({target})")
    for lang, block in re.findall(r"```([^\n]*)\n(.*?)```", text, flags=re.S):
        wide = [line for line in block.splitlines() if line_width(line) > CODE_WIDTH]
        if not wide:
            continue
        # 명령과 코드는 직접 줄일 수 있으므로 오류입니다. 실행 출력은 고칠 수 없으므로 경고만 합니다.
        if lang.strip() == "text":
            warnings.append(f"{name}: 출력 {len(wide)}줄이 휴대폰 한 줄(영문 {CODE_WIDTH}자)을 넘습니다. 필요한 열만 고르는 명령으로 줄일 수 있는지 봅니다: {wide[0][:30]}...")
        else:
            errors.append(f"{name}: 코드 {len(wide)}줄이 휴대폰 한 줄(영문 {CODE_WIDTH}자)을 넘습니다: {wide[0][:30]}...")
    for line in text.splitlines():
        if line.lstrip().startswith("|") and line.count("|") - 1 > 3 and not re.match(r"^\s*\|[\s:|-]+\|\s*$", line):
            warnings.append(f"{name}: 표의 열이 3개를 넘습니다. 휴대폰에서 읽기 어렵습니다")
            break
    n = body_length(text)
    if n > LIMIT:
        errors.append(f"{name}: 본문 {n}자 (공백 포함 {LIMIT}자 이내)")
    elif n < 300:
        warnings.append(f"{name}: 본문 {n}자로 너무 짧습니다")
    return n


def main() -> int:
    if len(sys.argv) != 2:
        print("사용: python3 tools/check_notes.py <과목>/<장 폴더>  예: python3 tools/check_notes.py os/01-overview")
        return 2
    repo, chapter = Path(__file__).resolve().parent.parent, sys.argv[1].rstrip("/")
    chapter_dir = repo / chapter
    readme = (chapter_dir / "README.md").read_text(encoding="utf-8")
    errors, warnings, report = [], [], []
    rows = re.findall(r"^\|\s*\d+\s*\|(.*?)\|\s*`([^`]+\.md)`\s*\|\s*(O?)\s*\|\s*([^|]+?)\s*\|\s*$", readme, re.M)
    if not rows:
        errors.append("README에서 소주제 표를 찾지 못했습니다")
    for name_cell, file, _pri, status in rows:
        if status not in STATUSES:
            errors.append(f"README: {file}의 상태 값이 잘못되었습니다 ({status})")
        exists = (chapter_dir / file).exists()
        linked = f"]({file})" in name_cell
        if status == "예정":
            if exists:
                errors.append(f"README: {file} 노트가 있는데 상태가 예정입니다")
            continue
        if not exists:
            errors.append(f"README: {file}의 상태가 {status}인데 노트 파일이 없습니다")
            continue
        if not linked:
            errors.append(f"README: 소주제 이름에 {file} 링크가 없습니다")
        n = check_note(chapter_dir / file, chapter_dir, errors, warnings)
        report.append(f"{file}={n}자")
    q = chapter_dir / "questions.md"
    if q.exists():
        qt = q.read_text(encoding="utf-8")
        for pat in BANNED:
            if re.search(pat, qt):
                errors.append(f"questions.md: 금지 표현 {pat}")
        if re.search(r"^\s*[-*]\s+\*\*[^*]+\*\*", qt, re.M):
            errors.append("questions.md: 목록 항목 앞에 굵은 머리말을 달지 않습니다")
        if qt.count("<details>") != qt.count("</details>"):
            errors.append("questions.md: <details> 짝이 맞지 않습니다")
        report.append(f"질문 {len(re.findall(r'^## Q\d+\.', qt, re.M))}개, 이어지는 질문 {len(re.findall(r'^### Q\d+-\d+\.', qt, re.M))}개")
    print(f"[{chapter}] " + ", ".join(report))
    for w in warnings:
        print("경고: " + w)
    for e in errors:
        print("오류: " + e)
    print(f"FAIL ({len(errors)}개 오류)" if errors else "PASS")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())

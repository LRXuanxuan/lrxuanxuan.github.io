"""Expand verified terms once per translation in the disposable Pages checkout.

Run without --apply for an audit. Never alter originals, metadata, URLs, math
or bibliography entries. Per-document entries resolve overloaded abbreviations.
"""

import argparse
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
front = re.compile(
    r"(?ms)\A\ufeff?---\s*\n.*?^---[ \t]*\r?\n|^---\r?\n(?:title|paper_id|date|job_id):.*?^---[ \t]*\r?\n"
)
mask = re.compile(
    r"(?ms)^[ *#\t]*(?:[0-9.IVX]+\s*)?(?:参考文献|参 考 文 献|References|REFERENCES)(?:[ \t]*[\(（【：:][^\n]{0,100})?[* \t]*$.*\Z|^ *\x60{3}.*?^ *\x60{3}[^\n]*|~~~.*?~~~|\x60[^\x60\n]+\x60|<!--.*?-->|</?[a-zA-Z][^>\n]*>|\{[%{].*?[%}]\}|!\[[^\]\n]*\]\([^\n]*?\)|\]\([^\n)]*\)|https?://[a-zA-Z0-9@\-._~:/?#\[\]!$&()*+,;=%]+|[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+|(?<!\\)\$\$.*?(?<!\\)\$\$|(?<![\\$])\$(?!\$)(?:\\\$|[^$\n]){1,1500}?\$|\\\(.*?\\\)|\\\[.*?\\\]|\\begin\{([a-zA-Z*]+)\}.*?\\end\{\1\}|(?i:^[\-*># ]*(?:英文原文|作者[:：*]|作者单位|作者简介|作者信息|作者贡献|原题|原始题目|英文题名|标题原文|原文标题|原文题名|英文题目|原英文标题|英文标题|英文原题|原文链接|原文 PDF|原论文英文|原始论文|论文链接|原文来源|原文出处|原论文链接|论文原文|原文版权|原文出版|原文许可|原文[:：*]|原作者|来源[:：*]|许可|翻译范围|翻译说明|翻译边界|原文信息|译文说明|版权|对应论文|返回论文|版本[:：*]|原始 PDF|下载|PDF |PDF[:：*]|完整性|翻译状态|范围与状态|原文文件|论文编号|机器辅助翻译|Original\b|论文标题[:：]|source:|title:|authors?:|pdf_sha|model:|doi[:：]|paper_id:|arxiv[:：])[^\n]*$)|^ *\[\d+\]\s+[A-Z][^\n]*$"
)
han = re.compile("[\u3400-\u9fff]")
token = re.compile(
    r"(?<![A-Za-z0-9_\\])i\.i\.d\.(?![a-zA-Z])|(?<![A-Za-z0-9_\\])(?:[0-9]+[A-Za-z]|[a-zA-Z])[A-Za-z0-9]*(?:[-‑–][A-Za-z0-9]+)*(?![A-Za-z0-9_])"
)


def masked(st, lit=False):
    def sub(m):
        return re.sub("[^\n]", " ", m[0])

    if lit:
        st = st.split('data-story-lang="en"')[0]
        st = re.sub('(?s)<section [^>]*lang="en".*?</section>', sub, st)
    st = front.sub(sub, st)
    st = re.sub(
        r"(?m)^(?:.*(?:IEEE (?:研究生|学生|高级)?会员|IEEE 会士|IEEE Fellow|IEEE Senior Member|IEEE Member)|[ *#]*[原英]文(?:标题|题名|原题).*)$",
        sub,
        st,
    )
    return mask.sub(sub, st)


def candidates(st, lit=False):
    out = {}
    for line in re.finditer(r"[^\n]+", masked(st, lit)):
        if not han.search(line[0]) and not re.match(r"\s*\|", line[0]):
            continue
        for m in token.finditer(line[0]):
            k = m[0]
            if (
                k in out
                or len(k) > 28
                or len(k) < 2
                or k not in {"Tx", "Rx", "i.i.d."}
                and not re.search(r"[A-Z].*[A-Z]|[a-z][A-Z]|[0-9][A-Z]|[A-Z][0-9]", k)
            ):
                continue
            i = line.start() + m.start()
            if k == "PDF" and not re.search(
                "密度|概率分布|probability density", st[max(0, i - 40) : i + 6], re.I
            ):
                continue
            if re.search(
                r"(?:[a-zA-Z0-9][._:]|[a-zA-Z][a-z]+\.[A-Za-z]*|@|#)$",
                st[max(0, i - 14) : i],
                re.ASCII,
            ):
                continue
            if (
                re.search(r"\[[^\]\n]*$", line[0][: m.start()])
                and "]" in line[0][m.end() :]
            ):
                continue
            if re.match(
                r"(?:[/_][A-Z0-9]{3,}|[._][a-zA-Z]{2,}\b|@)",
                st[i + len(k) : i + len(k) + 30],
            ):
                continue
            if re.search(
                r"^(?:\s*[-*># ]*)?(?:基金|项目编号|稿件编号|文献标识|论文编号|原文题目|作者邮箱|许可|译者说明|图表来源|参考文献|版权|致谢：|原稿|来源信息|原文文件|预印本|官方原文|翻译状态)",
                line[0],
            ):
                continue
            out[k] = i
    return out


def simple(text):
    return re.sub("[^a-z0-9]", "", text.lower())


def defined(st, i, end, long):
    left = st[max(0, i - 135) : i].rstrip(" \t*")
    right = st[end : end + 135].lstrip(" \t*")
    # Preserve full spellings supplied by the translator, in either order.
    # A compound term may itself contain a previously expanded short form.
    left = re.sub(r"(?<=[A-Za-z0-9])（[A-Za-z0-9 \-–&/]{3,95}）(?= |（|\()", "", left)
    for piece, before in [(left, True), (right, False)]:
        text = simple(piece)
        name = simple(long)
        if before and (text.endswith(name) or text.endswith(name + "s")):
            return True
        if not before and text.startswith(name):
            return True
    if re.search(r"[（(](?:[A-Za-z]{2,} ){1,10}[A-Za-z]{2,}[，,]\s*$", left):
        return True
    if re.match(r"^[（(，,]\s*(?:[A-Za-z]{2,} ){1,10}[A-Za-z]{2,}[)）]", right):
        return True
    return False


def insertion(st, i, k, long):
    j = i + len(k)
    left = st[max(0, i - 130) : i]
    right = st[j : j + 130]
    if k in ("Tx", "Rx") and (
        re.search(r"\b(?:Tx|Rx)[0-9]*[-–]$", left) or right.startswith(("–", "-"))
    ):
        return
    if k in ("DO", "CL", "SW", "SL", "DZ", "PP") and re.search(r"[a-zA-Z][（(]$", left):
        return
    if k in (
        "UE",
        "BS",
        "AI",
        "EU",
        "US",
        "IT",
        "ML",
        "PO",
        "CC",
        "MA",
        "IN",
        "CA",
        "WA",
        "IL",
        "PA",
        "ID",
        "MS",
        "MD",
        "NY",
        "CT",
        "TX",
        "CO",
        "FL",
        "LA",
        "NJ",
        "MI",
        "GA",
        "OH",
        "VA",
    ) and re.search(r"^[ ,]+\d{5}", right):
        return
    if re.search(
        r"\b(?:Trans\.|Proc\.|IEEE J\.|IEEE Access|arXiv:|doi:|IEEE Trans|IEEE Wireless Commun)\s*[^。\n]{0,54}$",
        left,
        re.I,
    ) or re.match(
        r"\s+(?:Trans\.|J\.|Proc\.|Conf\.|Commun\.|Signal Process\.|Access\b|Xplore\b)",
        right,
    ):
        return
    if (
        k == "PDF"
        and not re.search(
            r"(?:概率密度|密度函数|概率分布函数|probability density)[（(，, ]*$",
            left,
            re.I,
        )
        and not re.match(r"[（(](?:概率|密度)", right)
    ):
        return
    if (
        k == "AR"
        and right.startswith("(")
        and re.match(r"\(\d+\)", right)
        and long not in right
    ):
        return j + len(right.split(")")[0]) + 1, "（" + long + "）"
    if k == "AR" and re.match(r"^\(\d+\)", right) and long in right:
        return
    if re.search(r"[（(]\s*[^()\n（）]+?[,，]\s*$", left) and simple(left).endswith(
        simple(long)
    ):
        return
    if defined(st, i, j, long):
        return
    if re.search(
        r"(?:[a-zA-Z0-9][._:]|#|@|[\w-]+@[\w-]*|[\w-]+\.[\w-]+\.)$", left, re.ASCII
    ):
        return
    if re.match(r"(?:[.][a-zA-Z0-9]+(?:[./]|@)|/\d+|[._][a-zA-Z]{2,}\b|@)", right):
        return
    if re.search(r"[\[【][^】\]\n]*$", left) and re.match(r"[^】\]\n]*\]\(", right):
        return
    if re.search(r"(?:基金号|项目号|资助编号|编号|合同号)[：: ]*$", left) and re.match(
        r"[- /]?\d", right
    ):
        return
    if re.search(r"[（(]\s*$", left) and re.match(r"^\s*[)），,；;：:]", right):
        return i, long + ("，" if "（" in left[-3:] else ", ")
    # Inside a parenthesis use a comma to avoid nested parentheses.
    if re.search(r"[（(][^（）()\n]{0,90}$", left) and re.match(
        r"[^（）()\n]{0,90}[)）]", right
    ):
        return j, "，" + long
    if right.startswith("**") and left.endswith("**"):
        return j + 2, "（" + long + "）"
    return j, "（" + long + "）"


def expand(st, terms, literary=False):
    # Do not treat an acronym embedded in a supplied long form as a new first use.
    def hide_name(m):
        return m[1] + " " * len(m[2]) + m[3] if m[2] in spellings else m[0]

    spellings = set(terms.values())
    searchable = re.sub(
        r"([（(，,])([A-Za-z0-9 &’/–\-]{3,145})([）)，,])", hide_name, st
    )
    found = candidates(searchable, literary)
    if literary:
        for m in re.finditer(
            r"(?<![A-Za-z])(?:S\.O\.S\.|LLM)(?![A-Za-z])",
            st.split('data-story-lang="en"')[0],
        ):
            if m[0] in terms and not (
                m[0] == "LLM"
                and "译文说明" not in st[max(0, m.start() - 90) : m.start()]
            ):
                found.setdefault(m[0], m.start())
    additions = []
    seen = set()
    for key, i in sorted(found.items(), key=lambda pair: pair[1]):
        long = terms.get(key)
        if (
            not long
            or key in seen
            or (key.endswith("s") and key[:-1] in seen)
            or key + "s" in seen
        ):
            continue
        seen.add(key)
        change = insertion(st, i, key, long)
        if change:
            pos, value = change
            additions.append((pos, value, key, long))
    for pos, value, _, _ in reversed(additions):
        st = st[:pos] + value + st[pos:]
    return st, additions


def paths(root, pages):
    articles = (root / "papers/translations").glob("*.md")
    for article in sorted(
        articles,
        key=lambda p: p.stem[:10] if p.name.startswith("20") else "",
        reverse=True,
    ):
        yield article, False
        download = root / "assets/papers/translations" / article.name
        if download.is_file():
            yield download, False
    for post in sorted((root / "_posts").glob("*.md")):
        if post.stem in pages:
            yield post, True


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--apply", action="store_true", help="write changes in the build checkout"
    )
    parser.add_argument("--root", type=Path, default=HERE.parent)
    args = parser.parse_args()
    config = json.loads((HERE / "translation_terms.json").read_text("utf8"))
    total = count = files = 0
    for p, lit in paths(args.root, config["pages"]):
        files += 1
        st = p.read_bytes().decode("utf8")
        terms = dict({} if lit else config["terms"])
        terms.update(config["pages"].get(p.stem, {}))
        updated, changes = expand(st, terms, lit)
        if changes:
            if args.apply:
                p.write_bytes(updated.encode("utf8"))
            total += len(changes)
            count += 1
    print(f"Translation abbreviations: {total} insertions, {count}/{files} files")


if __name__ == "__main__":
    main()

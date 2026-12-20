import json
import unittest
from pathlib import Path

from expand_translation_terms import expand

HERE = Path(__file__).resolve().parent
CONFIG = json.loads((HERE / "translation_terms.json").read_text("utf8"))


class FirstUseTest(unittest.TestCase):
    def check(self, text, expected, extra=None, literary=False):
        terms = dict(CONFIG["terms"]) if not literary else {}
        terms.update(extra or {})
        result, _ = expand(text, terms, literary)
        self.assertEqual(result, expected)
        self.assertEqual(expand(result, terms, literary), (result, []))

    def test_original_and_chinese_titles(self):
        start = '---\ntitle: "CSI"\n---\n# CSI prediction\n**中文标题：** '
        self.check(
            start + "基于 CSI 的预测。后文 CSI。",
            start + "基于 CSI（Channel State Information） 的预测。后文 CSI。",
        )

    def test_parentheses(self):
        self.check(
            "信道状态信息（CSI）和基站（BS）。",
            "信道状态信息（Channel State Information，CSI）和基站（Base Station，BS）。",
        )

    def test_existing(self):
        for text in [
            "信道（Channel State Information，CSI）。",
            "信道 CSI（channel state information）。",
            "信道状态信息 (Channel State Information, CSI)。",
            "信道状态信息（CSI，Channel State Information）。",
        ]:
            self.check(text, text)

    def test_protected_text(self):
        start = "---\r\ntitle: 估计 CSI\r\n---\r\n**作者：** CSI。\n原题：CSI 与估计\n示例 \x60CSI\x60、[源](https://example.org/CSI) $x_{CSI}$。\n$$\nCSI=1\n$$\n"
        end = "\n## 参考文献\n[1] CSI 和 SNR。"
        self.check(
            start + "信道 CSI。" + end,
            start + "信道 CSI（Channel State Information）。" + end,
        )

    def test_caption_and_table(self):
        self.check(
            "**图 1** 信噪比（SNR）。\n| 指标 | NMSE |\n| SNR | 数值 |",
            "**图 1** 信噪比（Signal-to-Noise Ratio，SNR）。\n| 指标 | NMSE（Normalized Mean Square Error） |\n| SNR | 数值 |",
        )

    def test_overloaded(self):
        for context, phrase in [
            ("跨阵列互相关", "Cross-Array Cross-Correlation"),
            ("跨天线共轭相乘", "Cross-Antenna Conjugate Multiplication"),
        ]:
            self.check(
                f"{context}（CACC）", f"{context}（{phrase}，CACC）", {"CACC": phrase}
            )

    def test_download_and_probability(self):
        self.check(
            "[原图（PDF 第 4 页）](#page-4)\n概率密度函数（PDF）",
            "[原图（PDF 第 4 页）](#page-4)\n概率密度函数（Probability Density Function，PDF）",
            {"PDF": "Probability Density Function"},
        )

    def test_literature(self):
        end = '</section><section data-story-lang="en">An IOMS example.</section>'
        self.check(
            "文中（IOMS）" + end,
            "文中（Irregular Oriental Merchandise Seconds，IOMS）" + end,
            {"IOMS": "Irregular Oriental Merchandise Seconds"},
            True,
        )

    def test_unconfirmed_name(self):
        self.check("模型名称 ABCxyzQ。", "模型名称 ABCxyzQ。")


if __name__ == "__main__":
    unittest.main()

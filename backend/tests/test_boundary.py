from pathlib import Path
import unittest

from services.boundary_service import check_java_discount_boundary


class DiscountBoundaryTests(unittest.TestCase):
    def setUp(self):
        example = Path(__file__).resolve().parents[2] / "DiscountCalculator.java"
        self.source = example.read_text(encoding="utf-8")

    def test_stated_discount_flags_the_exact_boundary(self):
        finding, = check_java_discount_boundary(self.source)
        self.assertEqual(finding.line, 4)
        self.assertIn("returns 1,000", finding.message)
        self.assertIn("requires 900", finding.message)

    def test_fixed_and_undocumented_comparisons_are_not_reported(self):
        self.assertFalse(check_java_discount_boundary(self.source.replace("> 1000", ">= 1000")))
        self.assertFalse(check_java_discount_boundary(self.source.replace("// Bills of", "//")))

    def test_rule_uses_the_stated_amounts_and_ignores_text_blocks(self):
        other = self.source.replace("1,000", "2,500").replace("1000", "2_500")
        other = other.replace("₹100", "₹150").replace(" - 100", " - 150").replace("billAmount", "orderTotal")
        finding, = check_java_discount_boundary(other)
        self.assertIn("requires 2,350", finding.message)
        self.assertFalse(check_java_discount_boundary('String fixture = """\n' + other + '\n""";'))

public class DiscountCalculatorFixed {
    // Bills of ₹1,000 or more get ₹100 off.
    public static int calculateFinalBill(int billAmount) {
        if (billAmount >= 1000) {
            return billAmount - 100;
        }
        return billAmount;
    }
}

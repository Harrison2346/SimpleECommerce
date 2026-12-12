using SimpleECommerce.Api.Services;

namespace SimpleECommerce.Tests.Services;

public class PaymentSimulatorTests
{
    private readonly PaymentSimulator _simulator = new();

    [Theory]
    [InlineData("UPI")]
    [InlineData("Card")]
    [InlineData("CashOnDelivery")]
    public async Task ProcessPaymentAsync_ReturnsTrue_ForSupportedMethods(
        string paymentMethod)
    {
        var result = await _simulator.ProcessPaymentAsync(
            1000,
            paymentMethod);

        Assert.True(result);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-100)]
    public async Task ProcessPaymentAsync_ReturnsFalse_ForInvalidAmounts(
        decimal amount)
    {
        var result = await _simulator.ProcessPaymentAsync(
            amount,
            "UPI");

        Assert.False(result);
    }

    [Theory]
    [InlineData("PayPal")]
    [InlineData("Bitcoin")]
    [InlineData("upi")]
    [InlineData("")]
    public async Task ProcessPaymentAsync_ReturnsFalse_ForUnsupportedMethods(
        string paymentMethod)
    {
        var result = await _simulator.ProcessPaymentAsync(
            1000,
            paymentMethod);

        Assert.False(result);
    }
}

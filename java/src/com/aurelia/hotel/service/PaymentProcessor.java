package com.aurelia.hotel.service;

import com.aurelia.hotel.model.Payment;
import com.aurelia.hotel.model.Room;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.regex.Pattern;

/**
 * Simulates payment validation and authorization across Card, UPI, and NetBanking.
 */
public class PaymentProcessor {
    private static final Pattern EXPIRY_PATTERN = Pattern.compile("^(0[1-9]|1[0-2])/\\d{2}$");
    private static final Pattern CVV_PATTERN = Pattern.compile("^\\d{3,4}$");
    private static final Pattern UPI_PATTERN = Pattern.compile("^[\\w.\\-]+@[\\w.\\-]+$");
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    public record PaymentRequest(
            Payment.Method method,
            double amount,
            String cardHolder,
            String cardNumber,
            String expiry,
            String cvv,
            String upiId,
            String bankName
    ) {}

    public static void validate(PaymentRequest request) {
        if (request.amount() <= 0) {
            throw new IllegalArgumentException("Payment amount must be greater than zero.");
        }
        switch (request.method()) {
            case CARD -> {
                String digits = (request.cardNumber() == null ? "" : request.cardNumber()).replaceAll("\\D", "");
                if (request.cardHolder() == null || request.cardHolder().isBlank()) {
                    throw new IllegalArgumentException("Cardholder name is required.");
                }
                if (digits.length() < 13 || digits.length() > 19) {
                    throw new IllegalArgumentException("Enter a valid 13-19 digit card number.");
                }
                String exp = request.expiry() == null ? "" : request.expiry().trim();
                if (!EXPIRY_PATTERN.matcher(exp).matches()) {
                    throw new IllegalArgumentException("Card expiry must use MM/YY format.");
                }
                String cvv = request.cvv() == null ? "" : request.cvv().trim();
                if (!CVV_PATTERN.matcher(cvv).matches()) {
                    throw new IllegalArgumentException("CVV must be 3 or 4 digits.");
                }
            }
            case UPI -> {
                String upi = request.upiId() == null ? "" : request.upiId().trim();
                if (!UPI_PATTERN.matcher(upi).matches()) {
                    throw new IllegalArgumentException("Enter a valid UPI ID (e.g., guest@okaxis).");
                }
            }
            case NET_BANKING -> {
                if (request.bankName() == null || request.bankName().isBlank()) {
                    throw new IllegalArgumentException("Bank name is required for NetBanking.");
                }
            }
        }
    }

    public static Payment authorize(PaymentRequest request) {
        validate(request);

        String masked = switch (request.method()) {
            case CARD -> {
                String digits = request.cardNumber().replaceAll("\\D", "");
                yield "**** **** **** " + digits.substring(digits.length() - 4);
            }
            case UPI -> request.upiId().trim();
            case NET_BANKING -> request.bankName().trim() + " Online";
        };

        String txnId = "TXN-" + Long.toString(System.currentTimeMillis(), 36).toUpperCase() + "-" + randomCode(4);
        String authCode = "AUTH-" + randomCode(6);

        return new Payment(
                txnId,
                authCode,
                request.method(),
                masked,
                Room.roundCurrency(request.amount()),
                0.0,
                Payment.Status.PAID,
                Instant.now(),
                null
        );
    }

    private static String randomCode(int length) {
        StringBuilder sb = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            sb.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return sb.toString();
    }
}

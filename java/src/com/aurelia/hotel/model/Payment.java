package com.aurelia.hotel.model;

import java.time.Instant;

public class Payment {
    public enum Method {
        CARD("Card"),
        UPI("UPI"),
        NET_BANKING("NetBanking");

        private final String label;

        Method(String label) {
            this.label = label;
        }

        public String getLabel() {
            return label;
        }

        public static Method fromString(String value) {
            for (Method method : values()) {
                if (method.name().equalsIgnoreCase(value.trim())
                        || method.label.equalsIgnoreCase(value.trim())) {
                    return method;
                }
            }
            throw new IllegalArgumentException("Unsupported payment method: " + value);
        }
    }

    public enum Status {
        PAID("Paid"),
        REFUNDED("Refunded"),
        PARTIAL_REFUND("Partial Refund");

        private final String label;

        Status(String label) {
            this.label = label;
        }

        public String getLabel() {
            return label;
        }

        public static Status fromString(String value) {
            for (Status status : values()) {
                if (status.name().equalsIgnoreCase(value.trim())
                        || status.label.equalsIgnoreCase(value.trim())) {
                    return status;
                }
            }
            throw new IllegalArgumentException("Unknown payment status: " + value);
        }
    }

    private final String transactionId;
    private final String authCode;
    private final Method method;
    private final String maskedAccount;
    private final double amountPaid;
    private double refundedAmount;
    private Status status;
    private final Instant paidAt;
    private Instant refundedAt;

    public Payment(
            String transactionId,
            String authCode,
            Method method,
            String maskedAccount,
            double amountPaid,
            double refundedAmount,
            Status status,
            Instant paidAt,
            Instant refundedAt
    ) {
        this.transactionId = transactionId;
        this.authCode = authCode;
        this.method = method;
        this.maskedAccount = maskedAccount;
        this.amountPaid = Room.roundCurrency(amountPaid);
        this.refundedAmount = Room.roundCurrency(refundedAmount);
        this.status = status;
        this.paidAt = paidAt;
        this.refundedAt = refundedAt;
    }

    public void applyRefund(double refundAmount) {
        double safeRefund = Math.min(amountPaid, Math.max(0.0, Room.roundCurrency(refundAmount)));
        this.refundedAmount = safeRefund;
        this.status = safeRefund >= amountPaid ? Status.REFUNDED : Status.PARTIAL_REFUND;
        this.refundedAt = Instant.now();
    }

    public String getTransactionId() {
        return transactionId;
    }

    public String getAuthCode() {
        return authCode;
    }

    public Method getMethod() {
        return method;
    }

    public String getMaskedAccount() {
        return maskedAccount;
    }

    public double getAmountPaid() {
        return amountPaid;
    }

    public double getRefundedAmount() {
        return refundedAmount;
    }

    public Status getStatus() {
        return status;
    }

    public Instant getPaidAt() {
        return paidAt;
    }

    public Instant getRefundedAt() {
        return refundedAt;
    }
}

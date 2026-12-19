package com.masterservice.util;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Set;

public final class FeedbackUtil {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private static final String STATUS_ACTIVE = "ACTIVE";
    private static final String STATUS_INACTIVE = "INACTIVE";

    private static final String MODE_STEP_BY_STEP = "STEP_BY_STEP";
    private static final String MODE_ALL_QUESTIONS = "ALL_QUESTIONS";
    private static final String MODE_SECTION_WISE = "SECTION_WISE";

    private static final String EMAIL_PENDING = "PENDING";
    private static final String EMAIL_SENT = "SENT";
    private static final String EMAIL_FAILED = "FAILED";
    private static final String EMAIL_SUBMITTED = "SUBMITTED";

    private static final int MAX_QUESTION_DEPTH = 3;

    private static final Set<String> VALID_STATUSES = Set.of(STATUS_ACTIVE, STATUS_INACTIVE);
    private static final Set<String> VALID_RESPONSE_MODES = Set.of(MODE_STEP_BY_STEP, MODE_ALL_QUESTIONS, MODE_SECTION_WISE);
    private static final Set<String> VALID_EMAIL_STATUSES = Set.of(EMAIL_PENDING, EMAIL_SENT, EMAIL_FAILED, EMAIL_SUBMITTED);

    private static final Set<String> OPTION_BASED_TYPES = Set.of(
            "DROPDOWN", "SINGLE_SELECT", "EMOJI_RATING", "MULTIPLE_SELECT", "YES_NO"
    );

    private static final Set<String> VALID_ANSWER_TYPES = Set.of(
            "DROPDOWN", "SINGLE_SELECT", "EMOJI_RATING", "MULTIPLE_SELECT",
            "TEXT_FIELD", "TEXT_AREA", "STAR_RATING", "YES_NO", "DATE", "TIME", "NUMBER"
    );

    private FeedbackUtil() {
    }

    public static String statusActive() { return STATUS_ACTIVE; }
    public static String statusInactive() { return STATUS_INACTIVE; }
    public static String emailPending() { return EMAIL_PENDING; }
    public static String emailSent() { return EMAIL_SENT; }
    public static String emailFailed() { return EMAIL_FAILED; }
    public static String emailSubmitted() { return EMAIL_SUBMITTED; }
    public static int maxQuestionDepth() { return MAX_QUESTION_DEPTH; }

    public static boolean isValidStatus(String status) {
        return status != null && VALID_STATUSES.contains(status.toUpperCase());
    }

    public static boolean isValidResponseMode(String mode) {
        return mode != null && VALID_RESPONSE_MODES.contains(mode.toUpperCase());
    }

    public static boolean isValidEmailStatus(String status) {
        return status != null && VALID_EMAIL_STATUSES.contains(status.toUpperCase());
    }

    public static boolean isValidAnswerType(String answerType) {
        return answerType != null && VALID_ANSWER_TYPES.contains(answerType.toUpperCase());
    }

    public static boolean isOptionBasedType(String answerType) {
        return answerType != null && OPTION_BASED_TYPES.contains(answerType.toUpperCase());
    }

    public static String generateSecureToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}

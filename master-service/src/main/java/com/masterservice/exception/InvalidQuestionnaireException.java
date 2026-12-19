package com.masterservice.exception;

public class InvalidQuestionnaireException extends RuntimeException {
    public InvalidQuestionnaireException(String message) {
        super(message);
    }
}

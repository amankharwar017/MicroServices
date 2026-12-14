package com.masterservice.feedback.exception;

public class QuestionnaireCodeAlreadyExistsException extends RuntimeException {

    public QuestionnaireCodeAlreadyExistsException(String message) {
        super(message);
    }
}
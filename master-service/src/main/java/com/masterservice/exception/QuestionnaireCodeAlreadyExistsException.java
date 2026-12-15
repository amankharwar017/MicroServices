package com.masterservice.exception;

public class QuestionnaireCodeAlreadyExistsException extends RuntimeException {

    public QuestionnaireCodeAlreadyExistsException(String message) {
        super(message);
    }
}
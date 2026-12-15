package com.masterservice.exception;

public class QuestionOptionNotFoundException extends RuntimeException {

    public QuestionOptionNotFoundException(String message) {
        super(message);
    }
}
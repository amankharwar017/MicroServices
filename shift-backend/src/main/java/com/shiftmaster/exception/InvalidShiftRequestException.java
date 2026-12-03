package com.shiftmaster.exception;

public class InvalidShiftRequestException extends RuntimeException {
    public InvalidShiftRequestException(String message) {
        super(message);
    }
}
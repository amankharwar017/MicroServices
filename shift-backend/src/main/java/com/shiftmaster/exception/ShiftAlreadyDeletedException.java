package com.shiftmaster.exception;

public class ShiftAlreadyDeletedException extends RuntimeException {
    public ShiftAlreadyDeletedException(String message) {
        super(message);
    }
}
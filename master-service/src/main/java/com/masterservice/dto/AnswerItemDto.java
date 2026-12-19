package com.masterservice.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class AnswerItemDto {
    @NotNull(message = "Question ID is required")
    private Long questionId;
    private List<Long> selectedOptionIds;
    private String answerValue;
}

package com.masterservice.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class AnswerItemDto {
    @NotNull(message = "Question ID is required")
    private Long questionId;
    private List<Long> selectedOptionIds;
    private String answerValue;
}

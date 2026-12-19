package com.masterservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class FeedbackSubmissionRequestDto {
    @NotBlank(message = "Selected language is required")
    private String selectedLanguage;

    @NotEmpty(message = "Answers cannot be empty")
    @Valid
    private List<AnswerItemDto> answers;
}

package com.masterservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.util.List;

@Getter
@Setter
public class QuestionnaireRequestDto {
    @NotBlank(message = "Questionnaire name is required")
    private String questionnaireName;

    @NotBlank(message = "Questionnaire code is required")
    private String questionnaireCode;

    private String description;

    @NotEmpty(message = "At least one language is required")
    private List<String> languages;

    private boolean status = true;
    private LocalDate startDate;
    private LocalDate endDate;
    private String responseMode = "ALL_QUESTIONS";
    private boolean allowSingleSubmission = true;
}

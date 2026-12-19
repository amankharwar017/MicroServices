package com.masterservice.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.time.LocalDate;
import java.util.List;

@Data
public class QuestionnaireRequestDto {
    @NotBlank(message = "Questionnaire name is required")
    private String questionnaireName;

    @NotBlank(message = "Questionnaire code is required")
    private String questionnaireCode;

    private String description;

    @NotEmpty(message = "At least one language is required")
    private List<String> languages;

    private String status = "ACTIVE";
    private LocalDate startDate;
    private LocalDate endDate;
    private String responseMode = "ALL_QUESTIONS";

    @NotNull(message = "allowSingleSubmission is required")
    private Boolean allowSingleSubmission = true;
}

package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
public class QuestionnaireResponseDto {

    private Long id;

    private String questionnaireCode;

    private String questionnaireName;

    private String description;

    private String responseMode;

    private String status;

    private LocalDate startDate;

    private LocalDate endDate;

    private boolean allowSingleSubmission;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
    private String instructions;
    private String welcomeMessage;
    private String submitSuccessMessage;
    private String languageCode;
}
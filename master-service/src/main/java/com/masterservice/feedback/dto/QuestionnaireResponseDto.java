package com.masterservice.feedback.dto;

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
}
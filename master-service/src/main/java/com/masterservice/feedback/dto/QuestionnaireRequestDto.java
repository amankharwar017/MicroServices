package com.masterservice.feedback.dto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Getter
@Setter
public class QuestionnaireRequestDto {

    private String questionnaireCode;

    private String questionnaireName;

    private String description;

    private String responseMode = "STEP_BY_STEP";

    private String status = "DRAFT";

    private LocalDate startDate;

    private LocalDate endDate;

    private boolean allowSingleSubmission = true;
}
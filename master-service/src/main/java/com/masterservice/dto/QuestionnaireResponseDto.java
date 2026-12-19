package com.masterservice.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@Builder
public class QuestionnaireResponseDto {
    private Long id;
    private String questionnaireName;
    private String questionnaireCode;
    private String description;
    private List<String> languages;
    private boolean status;
    private LocalDate startDate;
    private LocalDate endDate;
    private String responseMode;
    private boolean allowSingleSubmission;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

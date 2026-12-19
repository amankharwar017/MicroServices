package com.masterservice.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class QuestionnaireResponseDto {
    private Long id;
    private String questionnaireName;
    private String questionnaireCode;
    private String description;
    private List<String> languages;
    private String status;
    private LocalDate startDate;
    private LocalDate endDate;
    private String responseMode;
    private Boolean allowSingleSubmission;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

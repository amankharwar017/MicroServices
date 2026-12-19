package com.masterservice.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class PublicQuestionnaireResponseDto {
    private Long questionnaireId;
    private String questionnaireName;
    private String questionnaireCode;
    private String description;
    private List<String> languages;
    private String responseMode;
    private Boolean allowSingleSubmission;
    private String recipientEmail;
    private List<SectionResponseDto> sections;
}

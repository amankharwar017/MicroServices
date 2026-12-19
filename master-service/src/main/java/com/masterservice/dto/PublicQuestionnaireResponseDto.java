package com.masterservice.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
@Builder
public class PublicQuestionnaireResponseDto {
    private Long questionnaireId;
    private String questionnaireName;
    private String questionnaireCode;
    private String description;
    private List<String> languages;
    private String responseMode;
    private boolean allowSingleSubmission;
    private String recipientEmail;
    private List<SectionResponseDto> sections;
}

package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionnaireLanguageResponseDto {

    private Long id;
    private Long questionnaireId;
    private String languageCode;
    private String languageName;
    private boolean defaultLanguage;
    private String instructions;
    private String welcomeMessage;
    private String submitSuccessMessage;
}
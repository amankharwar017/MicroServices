package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionnaireLanguageRequestDto {

    private String languageCode;
    private String languageName;
    private boolean defaultLanguage;
}
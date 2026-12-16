package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionTranslationRequestDto {

    private String languageCode;
    private String questionText;
    private String helperText;
    private String placeholder;
}
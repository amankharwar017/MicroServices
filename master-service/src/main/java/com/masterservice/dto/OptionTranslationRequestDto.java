package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OptionTranslationRequestDto {

    private String languageCode;
    private String optionLabel;
}
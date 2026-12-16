package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OptionTranslationResponseDto {

    private Long id;
    private Long optionId;
    private String languageCode;
    private String optionLabel;
}
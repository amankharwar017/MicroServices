
package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionnaireTranslationRequestDto {

    private String languageCode;
    private String questionnaireName;
    private String description;
}

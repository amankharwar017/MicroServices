
package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionnaireTranslationResponseDto {

    private Long id;
    private Long questionnaireId;
    private String languageCode;
    private String questionnaireName;
    private String description;
}

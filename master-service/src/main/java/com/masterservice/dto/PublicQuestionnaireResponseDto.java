
package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class PublicQuestionnaireResponseDto {

    private QuestionnaireResponseDto questionnaire;

    private List<QuestionResponseDto> questions;

    private List<QuestionOptionResponseDto> options;

    private List<SectionResponseDto> sections;
}

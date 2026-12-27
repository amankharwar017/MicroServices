package com.masterservice.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.util.List;
import java.util.Map;

@Getter
@Setter
@Builder
public class PublicQuestionnaireResponseDto {
    private String questionnaireName;
    private List<String> languages;
    private int totalQuestions;
    private Map<String, QuestionResponseDto> questions;
}

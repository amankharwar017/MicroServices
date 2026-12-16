package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionConditionRequestDto {

    private Long questionId;
    private Long sourceQuestionId;
    private String conditionOperator;
    private String conditionValue;
    private String logicalOperator = "AND";
}
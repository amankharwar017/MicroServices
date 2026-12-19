package com.masterservice.dto;

import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class QuestionAnswerNodeDto {
    private Long questionId;
    private String question;
    private String answerType;
    private List<Long> selectedOptionIds;
    private String answerValue;
    private List<QuestionAnswerNodeDto> subQuestions;
}

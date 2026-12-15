package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionOrderRequestDto {
    private Long questionId;
    private Integer displayOrder;
}
package com.masterservice.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class QuestionOrderRequestDto {
    @NotNull(message = "ID is required")
    private Long id;

    @NotNull(message = "Display order is required")
    private Integer displayOrder;
}

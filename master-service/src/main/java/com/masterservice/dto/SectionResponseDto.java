package com.masterservice.dto;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@Builder
public class SectionResponseDto {
    private Long id;
    private Long questionnaireId;
    private String sectionName;
    private String description;
    private Integer displayOrder;
    private boolean status;
    private List<QuestionResponseDto> questions;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}

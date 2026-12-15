package com.masterservice.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SectionRequestDto {
    private String sectionName;
    private String description;
    private Integer displayOrder;
}

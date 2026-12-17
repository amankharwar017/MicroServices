package com.masterservice.service;

import com.masterservice.dto.SectionRequestDto;
import com.masterservice.dto.SectionResponseDto;
import com.masterservice.entity.QuestionSection;
import com.masterservice.entity.Questionnaire;
import com.masterservice.exception.QuestionnaireNotFoundException;
import com.masterservice.exception.SectionNotFoundException;
import com.masterservice.repository.QuestionSectionRepository;
import com.masterservice.repository.QuestionnaireRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class SectionService {

    private final QuestionnaireRepository questionnaireRepository;
    private final QuestionSectionRepository questionSectionRepository;

    public SectionResponseDto createSection(Long questionnaireId, SectionRequestDto request) {
        Questionnaire questionnaire = questionnaireRepository.findById(questionnaireId)
                .orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found"));
        QuestionSection section = new QuestionSection();
        BeanUtils.copyProperties(request, section);
        section.setQuestionnaire(questionnaire);
        QuestionSection savedSection = questionSectionRepository.save(section);
        SectionResponseDto response = new SectionResponseDto();
        BeanUtils.copyProperties(savedSection, response);
        response.setQuestionnaireId(questionnaire.getId());
        return response;
    }

    public List<SectionResponseDto> getSectionsByQuestionnaire(Long questionnaireId) {
        if (!questionnaireRepository.existsById(questionnaireId)) {
            throw new QuestionnaireNotFoundException("Questionnaire not found");
        }
        return questionSectionRepository.findByQuestionnaire_IdOrderByDisplayOrderAsc(questionnaireId)
                .stream().map(section -> {
                    SectionResponseDto response = new SectionResponseDto();
                    BeanUtils.copyProperties(section, response);
                    response.setQuestionnaireId(section.getQuestionnaire().getId());
                    return response;
                }).toList();
    }

    public SectionResponseDto updateSection(Long sectionId, SectionRequestDto request) {
        QuestionSection section = questionSectionRepository.findById(sectionId)
                .orElseThrow(() -> new SectionNotFoundException("Section not found"));
        BeanUtils.copyProperties(request, section);
        QuestionSection updatedSection = questionSectionRepository.save(section);
        SectionResponseDto response = new SectionResponseDto();
        BeanUtils.copyProperties(updatedSection, response);
        response.setQuestionnaireId(updatedSection.getQuestionnaire().getId());

        return response;
    }

    public void deleteSection(Long sectionId) {
        QuestionSection section = questionSectionRepository.findById(sectionId)
                .orElseThrow(() -> new SectionNotFoundException("Section not found"));
        section.setActive(false);
        questionSectionRepository.save(section);
    }
}

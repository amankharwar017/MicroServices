package com.masterservice.service;

import com.masterservice.dto.QuestionOrderRequestDto;
import com.masterservice.dto.QuestionRequestDto;
import com.masterservice.dto.QuestionResponseDto;
import com.masterservice.entity.Question;
import com.masterservice.entity.QuestionSection;
import com.masterservice.exception.ResourceNotFoundException;
import com.masterservice.repository.QuestionRepository;
import com.masterservice.repository.QuestionSectionRepository;
import com.masterservice.util.FeedbackUtil;
import com.masterservice.validator.FeedbackValidator;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class QuestionService {

    private final QuestionRepository questionRepository;
    private final QuestionSectionRepository sectionRepository;
    private final FeedbackValidator feedbackValidator;

    @Transactional
    public ResponseEntity<QuestionResponseDto> createQuestion(QuestionRequestDto dto) {
        QuestionSection section = sectionRepository.findById(dto.getSectionId()).orElseThrow(() -> new ResourceNotFoundException("Section not found with id: " + dto.getSectionId()));
        Question parent = null;
        if (dto.getParentQuestionId() != null) parent = findById(dto.getParentQuestionId());
        Question question = new Question();
        BeanUtils.copyProperties(dto, question);
        question.setSection(section);
        question.setParentQuestion(parent);
        question.setAnswerType(dto.getAnswerType().toUpperCase());
        question.setDisplayOrder(dto.getDisplayOrder() != null ? dto.getDisplayOrder() : 0);
        feedbackValidator.validateQuestion(question, parent, section.getQuestionnaire().getLanguages());
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(questionRepository.save(question)));
    }

    @Transactional(readOnly = true)
    public ResponseEntity<List<QuestionResponseDto>> getQuestionsBySectionResponse(Long sectionId) {
        return ResponseEntity.ok(getQuestionsBySection(sectionId));
    }

    @Transactional(readOnly = true)
    public List<QuestionResponseDto> getQuestionsBySection(Long sectionId) {
        return questionRepository.findBySectionIdAndParentQuestionIsNullOrderByDisplayOrderAsc(sectionId)
                .stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public ResponseEntity<QuestionResponseDto> getQuestionById(Long id) {
        return ResponseEntity.ok(toDto(findById(id)));
    }

    @Transactional
    public ResponseEntity<QuestionResponseDto> updateQuestion(Long id, QuestionRequestDto dto) {
        Question existing = findById(id);
        QuestionSection section = sectionRepository.findById(dto.getSectionId()).orElseThrow(() -> new ResourceNotFoundException("Section not found with id: " + dto.getSectionId()));
        Question parent = null;
        if (dto.getParentQuestionId() != null) {
            parent = findById(dto.getParentQuestionId());
        }
        BeanUtils.copyProperties(dto, existing, "id", "createdAt", "updatedAt", "feedbackSubQuestion", "section", "parentQuestion");
        existing.setSection(section);
        existing.setParentQuestion(parent);
        existing.setAnswerType(dto.getAnswerType().toUpperCase());
        feedbackValidator.validateQuestion(existing, parent, section.getQuestionnaire().getLanguages());
        return ResponseEntity.ok(toDto(questionRepository.save(existing)));
    }

    @Transactional
    public ResponseEntity<Void> deleteQuestion(Long id) {
        Question existing = findById(id);
        questionRepository.delete(existing);
        return ResponseEntity.noContent().build();
    }

    @Transactional
    public ResponseEntity<Void> reorderQuestions(List<QuestionOrderRequestDto> orders) {
        for (QuestionOrderRequestDto order : orders) {
            Question q = findById(order.getId());
            q.setDisplayOrder(order.getDisplayOrder());
            questionRepository.save(q);
        }
        return ResponseEntity.ok().build();
    }

    public Question findById(Long id) {
        return questionRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Question not found with id: " + id));
    }

    public QuestionResponseDto toDto(Question q) {
        QuestionResponseDto dto = QuestionResponseDto.builder().build();
        BeanUtils.copyProperties(q, dto, "feedbackSubQuestion", "parentQuestionId", "sectionId");
        Map<String, List<QuestionResponseDto>> subMap = new LinkedHashMap<>();
        if (q.getFeedbackSubQuestion() != null) {
            for (Question subEntity : q.getFeedbackSubQuestion()) {
                QuestionResponseDto subDto = toDto(subEntity);
                List<String> keys = (subEntity.getTicketFor() != null && !subEntity.getTicketFor().isEmpty())
                        ? subEntity.getTicketFor()
                        : List.of("default");
                for (String key : keys) {
                    subMap.computeIfAbsent(key, k -> new ArrayList<>()).add(subDto);
                }
            }
        }
        dto.setFeedbackSubQuestion(subMap);
        if (q.getOption() == null || q.getOption().isEmpty()) {
            dto.setTicketFor(List.of());
        }
        dto.setParentQuestionId(q.getParentQuestion() != null ? q.getParentQuestion().getId() : null);
        dto.setSectionId(q.getSection().getId());
        dto.setSectionName(q.getSection().getSectionName());
        dto.setQuestionnaireId(q.getSection().getQuestionnaire() != null ? q.getSection().getQuestionnaire().getId() : null);
        return dto;
    }
}

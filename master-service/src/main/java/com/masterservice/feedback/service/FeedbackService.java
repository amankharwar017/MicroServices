package com.masterservice.feedback.service;

import com.masterservice.feedback.dto.QuestionnaireRequest;
import com.masterservice.feedback.dto.QuestionnaireResponse;
import com.masterservice.feedback.entity.Questionnaire;
import com.masterservice.feedback.exception.QuestionnaireCodeAlreadyExistsException;
import com.masterservice.feedback.exception.QuestionnaireNotFoundException;
import com.masterservice.feedback.repository.QuestionnaireRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class FeedbackService {

    private final QuestionnaireRepository questionnaireRepository;

    public QuestionnaireResponse createQuestionnaire(QuestionnaireRequest request) {
        if (questionnaireRepository.existsByQuestionnaireCode(request.getQuestionnaireCode())) {
            throw new QuestionnaireCodeAlreadyExistsException("Questionnaire code already exists: " + request.getQuestionnaireCode());
        }
        Questionnaire questionnaire = new Questionnaire();
        BeanUtils.copyProperties(request, questionnaire);
        questionnaire.setCreatedAt(LocalDateTime.now());
        Questionnaire savedQuestionnaire = questionnaireRepository.save(questionnaire);
        QuestionnaireResponse response = new QuestionnaireResponse();
        BeanUtils.copyProperties(savedQuestionnaire, response);

        return response;
    }

    public List<QuestionnaireResponse> getAllQuestionnaires() {
        return questionnaireRepository.findAll().stream().map(questionnaire -> {
                    QuestionnaireResponse response = new QuestionnaireResponse();
                    BeanUtils.copyProperties(questionnaire, response);
                    return response;
                }).toList();
    }

    public QuestionnaireResponse getQuestionnaireById(Long id) {
        Questionnaire questionnaire = questionnaireRepository.findById(id).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        QuestionnaireResponse response = new QuestionnaireResponse();
        BeanUtils.copyProperties(questionnaire, response);
        return response;
    }

    public QuestionnaireResponse updateQuestionnaire(Long id, QuestionnaireRequest request) {

        Questionnaire questionnaire = questionnaireRepository.findById(id).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        if (questionnaireRepository.existsByQuestionnaireCodeAndIdNot(request.getQuestionnaireCode(), id)) {
            throw new QuestionnaireCodeAlreadyExistsException("Questionnaire code already exists: " + request.getQuestionnaireCode());
        }

        BeanUtils.copyProperties(request, questionnaire);
        questionnaire.setUpdatedAt(LocalDateTime.now());
        Questionnaire updatedQuestionnaire = questionnaireRepository.save(questionnaire);
        QuestionnaireResponse response = new QuestionnaireResponse();
        BeanUtils.copyProperties(updatedQuestionnaire, response);

        return response;
    }

    public void deleteQuestionnaire(Long id) {

        Questionnaire questionnaire = questionnaireRepository.findById(id).orElseThrow(() -> new QuestionnaireNotFoundException("Questionnaire not found with ID: " + id));
        questionnaireRepository.delete(questionnaire);
    }
}
package com.masterservice.repository;

import com.masterservice.entity.FeedbackInvitation;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface FeedbackInvitationRepository extends JpaRepository<FeedbackInvitation, Long> {
    Optional<FeedbackInvitation> findByUniqueToken(String uniqueToken);

    @Query("SELECT i FROM FeedbackInvitation i WHERE " +
           "(:questionnaireId IS NULL OR i.questionnaire.id = :questionnaireId) AND " +
           "(:emailStatus IS NULL OR i.emailStatus = :emailStatus) AND " +
           "(:search IS NULL OR LOWER(i.recipientEmail) LIKE LOWER(CONCAT('%', :search, '%')) " +
           "OR LOWER(i.questionnaire.questionnaireName) LIKE LOWER(CONCAT('%', :search, '%')))")
    Page<FeedbackInvitation> searchInvitations(@Param("questionnaireId") Long questionnaireId,
                                               @Param("emailStatus") String emailStatus,
                                               @Param("search") String search,
                                               Pageable pageable);
}

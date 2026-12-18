package org.manu.wcpregnant.bdd.seed;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.manu.wcpregnant.bdd.dao.ToiletDAO;
import org.manu.wcpregnant.bdd.repository.ToiletteRepository;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Tests unitaires de {@link FranceToiletSeeder} : skip sur base non vide,
 * insertion dans la bounding box, mise a l'echelle de la densite et decoupage en lots.
 */
@ExtendWith(MockitoExtension.class)
class FranceToiletSeederTest {

    private static final double MIN_LAT = 48.0;
    private static final double MAX_LAT = 48.05;
    private static final double MIN_LNG = -1.7;
    private static final double MAX_LNG = -1.65;

    @Mock
    private ToiletteRepository repository;

    @Mock
    private EntityManager entityManager;

    private FranceToiletSeeder seeder;

    @BeforeEach
    void setUp() {
        seeder = new FranceToiletSeeder(repository, entityManager, 2.0, 5,
                MIN_LAT, MAX_LAT, MIN_LNG, MAX_LNG);
    }

    @Test
    void seedFrance_shouldSkip_whenDatabaseNotEmpty() {
        // Arrange
        when(repository.count()).thenReturn(7L);

        // Act
        seeder.seedFrance();

        // Assert
        verify(repository, never()).saveAllAndFlush(any());
        verify(entityManager, never()).clear();
    }

    @Test
    @SuppressWarnings("unchecked")
    void seedFrance_shouldInsertWithinBoundingBox_whenEnabled() {
        // Arrange
        when(repository.count()).thenReturn(0L);
        ArgumentCaptor<List<ToiletDAO>> captor = ArgumentCaptor.forClass(List.class);

        // Act
        seeder.seedFrance();

        // Assert
        verify(repository, atLeastOnce()).saveAllAndFlush(captor.capture());
        verify(entityManager, atLeastOnce()).clear();
        List<ToiletDAO> all = captor.getAllValues().stream()
                .flatMap(List::stream)
                .toList();
        assertThat(all).isNotEmpty();
        assertThat(all).allSatisfy(toilet -> {
            assertThat(toilet.getPosition().getLatitude()).isBetween(MIN_LAT, MAX_LAT);
            assertThat(toilet.getPosition().getLongitude()).isBetween(MIN_LNG, MAX_LNG);
        });
    }

    @Test
    @SuppressWarnings("unchecked")
    void seedFrance_shouldScaleWithDensity_whenDensityDoubles() {
        // Arrange
        when(repository.count()).thenReturn(0L);
        ArgumentCaptor<List<ToiletDAO>> captor1 = ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<List<ToiletDAO>> captor3 = ArgumentCaptor.forClass(List.class);
        FranceToiletSeeder seeder1 = new FranceToiletSeeder(repository, entityManager, 1.0, 100,
                MIN_LAT, MAX_LAT, MIN_LNG, MAX_LNG);
        FranceToiletSeeder seeder3 = new FranceToiletSeeder(repository, entityManager, 3.0, 100,
                MIN_LAT, MAX_LAT, MIN_LNG, MAX_LNG);

        // Act
        seeder1.seedFrance();
        verify(repository, atLeastOnce()).saveAllAndFlush(captor1.capture());
        long count1 = captor1.getAllValues().stream().mapToLong(List::size).sum();
        org.mockito.Mockito.clearInvocations(repository, entityManager);
        when(repository.count()).thenReturn(0L);
        seeder3.seedFrance();
        verify(repository, atLeastOnce()).saveAllAndFlush(captor3.capture());
        long count3 = captor3.getAllValues().stream().mapToLong(List::size).sum();

        // Assert
        assertThat(count1).isPositive();
        assertThat(count3).isEqualTo(3 * count1);
    }

    @Test
    @SuppressWarnings("unchecked")
    void seedFrance_shouldFlushInChunks_whenChunkSizeSmall() {
        // Arrange
        when(repository.count()).thenReturn(0L);
        FranceToiletSeeder chunked = new FranceToiletSeeder(repository, entityManager, 2.0, 3,
                MIN_LAT, MAX_LAT, MIN_LNG, MAX_LNG);
        ArgumentCaptor<List<ToiletDAO>> captor = ArgumentCaptor.forClass(List.class);

        // Act
        chunked.seedFrance();

        // Assert
        verify(repository, atLeastOnce()).saveAllAndFlush(captor.capture());
        assertThat(captor.getAllValues()).isNotEmpty();
        assertThat(captor.getAllValues()).allSatisfy(chunk -> assertThat(chunk).hasSizeLessThanOrEqualTo(3));
    }
}
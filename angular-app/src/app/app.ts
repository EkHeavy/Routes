import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  ViewChild,
  computed,
  signal
} from '@angular/core';

interface Trip {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  routeIds: number[];
  i: number;
}

interface CatalogStats {
  routeCount: number;
  favoriteCount: number;
  apiStatus: 'loading' | 'success' | 'error';
}

@Component({
  selector: 'app-root',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  styleUrl: './app.css',
  templateUrl: './app.html'
})
export class App {
  // Статистика React-каталога
  protected readonly routeCount = signal(0);
  protected readonly favoriteCount = signal(0);

  protected readonly apiStatus =
    signal<CatalogStats['apiStatus']>('loading');

  // Данные создаваемой поездки
  protected readonly tripName = signal('');
  protected readonly tripStartDate = signal('');
  protected readonly tripEndDate = signal('');

  // Созданные поездки
  protected readonly trips = signal<Trip[]>([]);

  // Ссылки на поля выбора даты
  @ViewChild('startDatePicker')
  protected startDatePicker!: ElementRef<HTMLInputElement>;

  @ViewChild('endDatePicker')
  protected endDatePicker!: ElementRef<HTMLInputElement>;

  // Проверка дат
  protected readonly dateError = computed(() => {
    const startDate = this.tripStartDate();
    const endDate = this.tripEndDate();

    if (!startDate || !endDate) {
      return '';
    }

    if (endDate < startDate) {
      return 'Дата окончания не может быть раньше даты начала';
    }

    return '';
  });

  // Обе даты заполнены и корректны
  protected readonly datesAreValid = computed(() => {
    return Boolean(
      this.tripStartDate() &&
      this.tripEndDate() &&
      !this.dateError()
    );
  });

  // Проверка возможности создания поездки
  protected readonly canCreateTrip = computed(() => {
    return Boolean(
      this.tripName().trim() &&
      this.datesAreValid()
    );
  });

  // Открытие календарей
  protected openStartDatePicker(): void {
    this.startDatePicker.nativeElement.showPicker();
  }

  protected openEndDatePicker(): void {
    this.endDatePicker.nativeElement.showPicker();
  }

  // Изменение названия поездки
  protected setTripName(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.tripName.set(input.value);
  }

  // Изменение даты начала
  protected setTripStartDate(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.tripStartDate.set(input.value);

    if (
      this.tripEndDate() &&
      this.tripEndDate() < input.value
    ) {
      this.tripEndDate.set('');
    }
  }

  // Изменение даты окончания
  protected setTripEndDate(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.tripEndDate.set(input.value);
  }

  // Создание поездки
  protected createTrip(): void {
    if (!this.canCreateTrip()) {
      return;
    }

    const newTrip: Trip = {
      id: crypto.randomUUID(),
      name: this.tripName().trim(),
      startDate: this.tripStartDate(),
      endDate: this.tripEndDate(),
      routeIds: [],
      i: 0
    };

    this.trips.update(currentTrips => [
      ...currentTrips,
      newTrip
    ]);

    // Очистка формы
    this.tripName.set('');
    this.tripStartDate.set('');
    this.tripEndDate.set('');
  }

  // Удаление поездки
  protected deleteTrip(trip: Trip): void {
    const confirmed = window.confirm(
      `Удалить поездку «${trip.name}»?`
    );

    if (!confirmed) {
      return;
    }

    this.trips.update(currentTrips =>
      currentTrips.filter(
        currentTrip => currentTrip.id !== trip.id
      )
    );
  }

  // Получение статистики из React
  protected updateStats(event: Event): void {
    const detail =
      (event as CustomEvent<CatalogStats>).detail;

    if (!detail) {
      return;
    }

    this.routeCount.set(detail.routeCount);
    this.favoriteCount.set(detail.favoriteCount);
    this.apiStatus.set(detail.apiStatus);
  }

protected toggleRoute(tripId: string, routeId: number, event: Event): void {
  const checkbox = event.target as HTMLInputElement;

  this.trips.update(trips => trips.map(trip => {
    if (trip.id !== tripId) {
      return trip;
    }

    // Считаем только когда состояние галочки действительно изменилось.
    if (trip.routeIds.includes(routeId) === checkbox.checked) {
      return trip;
    }

    let i = trip.i;
    let routeIds = trip.routeIds;

    if (checkbox.checked) {
      i++;
      routeIds = [...routeIds, routeId];
    } else {
      i--;
      routeIds = routeIds.filter(id => id !== routeId);
    }

    return { ...trip, i, routeIds };
  }));
}}
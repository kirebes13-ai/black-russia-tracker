export type JobType = 'ТК' | 'Водолаз' | 'Инкассатор' | 'Стройка' | 'Другое'
export type Shift = { id: string; started_at: string; ended_at: string | null; start_balance: number; end_balance: number | null; profit: number | null; job_type: JobType | null; created_at: string }
export type Resale = { id: string; item_name: string; bought_at: string; sold_at: string | null; buy_price: number; sell_price: number | null; profit: number | null; created_at: string }
export type GoalCategory = 'Машина' | 'Бизнес' | 'Дом' | 'Скин / Аксы' | 'Другое'
export type Goal = { id: string; name: string; category: GoalCategory; initial_balance: number; target_amount: number; deadline: string | null; created_at: string; updated_at: string }
export type TrackerData = { shifts: Shift[]; resales: Resale[]; goal: Goal | null }

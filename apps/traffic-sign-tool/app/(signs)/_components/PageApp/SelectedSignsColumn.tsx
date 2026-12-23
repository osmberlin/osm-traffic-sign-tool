import { useParamSigns } from '@app/app/(signs)/_components/store/useParamSigns.search'
import { StateHelper } from '@app/app/_components/layout/StateHelper'
import { getSignRowKeys, reorderSignRows } from '@app/src/features/searchParams/signRows'
import { Reorder } from 'framer-motion'
import { SelectedSign } from './selectedSigns/SelectedSign'

export const SelectedSignsColumn = () => {
  const { paramSigns, setParamSigns } = useParamSigns()

  const rowKeys = getSignRowKeys(paramSigns)
  const updateParamSigns = (list: string[]) => {
    setParamSigns(reorderSignRows(paramSigns, list))
  }

  return (
    <>
      <Reorder.Group
        axis="y"
        values={rowKeys}
        onReorder={updateParamSigns}
        className="flex w-full flex-col gap-3 text-base"
      >
        {paramSigns.map((sign, index) => (
          <SelectedSign key={rowKeys[index]} rowKey={rowKeys[index]!} sign={sign} />
        ))}
        {/*
        // Has weird side effects with changing the value of a sign which counts as delete+readd
        <AnimatePresence></AnimatePresence>
         */}
      </Reorder.Group>

      <StateHelper state={{ paramSigns }} />
    </>
  )
}

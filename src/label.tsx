import {forwardRef, type ComponentPropsWithoutRef} from 'react';
import {classes} from './classes.js';
export interface LabelProps extends ComponentPropsWithoutRef<'label'> {
  requiredMark?: boolean;
}
export const Label=forwardRef<HTMLLabelElement,LabelProps>(function Label({className,children,requiredMark,...props},ref){
  return <label {...props} ref={ref} className={classes('rw-label',className)}>
    {children}{requiredMark&&<span aria-hidden="true"> *</span>}
  </label>;
});

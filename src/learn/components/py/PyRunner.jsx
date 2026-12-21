import { useContext } from 'react';
import { LessonContext } from '../LessonContext';
import PyCell from './PyCell';
import { lessonNs } from '../../lib/py/notebook';

// ```pyrun block of a Python lesson: a notebook cell that shares variables with the other
// cells of the same lesson (like cells of one Jupyter notebook).
export default function PyRunner({ body, meta = '' }) {
  const { n } = useContext(LessonContext);
  return (
    <div className="not-prose my-4">
      <PyCell ns={lessonNs(n)} source={body.replace(/\n+$/, '')} expectError={/\berror\b/.test(meta)} />
    </div>
  );
}

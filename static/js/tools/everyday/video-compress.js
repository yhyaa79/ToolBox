import original from '../media/video/compress.js';
export default {
  ...original,
  slug: 'video-compress',
  inputs: original.inputs.map(input => input.name === 'crf' ? {...input, advanced:true, default:'23'} : input),
};
